/* DynamiteOrbit.ai — the sample board « capteur » written as an IPC-2581 file (revision C), with the structure of the test cases the
   IPC-2581 consortium publishes (ipc2581.com) — nothing of them copied : the board is the platform's own fictional sample. The standard
   itself (sold by IPC) was not read. Millimetres, the line widths in inches (each dictionary says its units), the board at (10, 5), the
   capacitor on the bottom (mirror), the LED turned 45°, a plated hole per pin and via on the drill layer, the planes as contours, a
   bill of materials and its approved part numbers. Also a fictional Altium project file (.PrjPcb) : the list of its documents.
   Read back, the IPC-2581 file must give the board of the KiCad sample (tests/node/pcba_import_ipc2581.test.mjs). */

const OX = -90, OY = 115, f = (v) => String(Math.round(v * 1e6) / 1e6), IN = (mm) => f(mm / 25.4);
const at = (x, y) => [x + OX, OY - y];
const rotK = (p, deg) => { const t = (deg * Math.PI) / 180; return [p[0] * Math.cos(t) + p[1] * Math.sin(t), -p[0] * Math.sin(t) + p[1] * Math.cos(t)]; };      // KiCad : Y down, counter-clockwise on screen
const rotY = (p, deg) => { const t = (deg * Math.PI) / 180; return [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t)]; };      // Y up
const xy = (p) => `x="${f(p[0])}" y="${f(p[1])}"`, esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** The IPC-2581 file of the sample, as text. */
export function capteurIpc2581(CAPTEUR) {
  const prims = new Map(), lines = new Map(), prim = (def) => { if (!prims.has(def)) prims.set(def, `P${prims.size + 1}`); return prims.get(def); }, line = (w) => { const k = f(w); if (!lines.has(k)) lines.set(k, `W${lines.size + 1}`); return lines.get(k); };
  const CU = ["TOP", "IN1", "IN2", "BOTTOM"], feats = Object.fromEntries([...CU, "DRILL"].map((l) => [l, []])), comps = [], pkgs = [], nets = new Map(), bom = new Map();
  const addNet = (n, ref, pin) => { if (!n || /^unconnected/.test(n)) return; if (!nets.has(n)) nets.set(n, []); nets.get(n).push(`<PinRef componentRef="${ref}" pin="${pin}"/>`); };
  const HEIGHT = { R1: 0.55, R2: 0.55, C1: 0.8, U1: 1.75, J1: 8.5, D1: 0.6 };
  for (const F of CAPTEUR.filter((x) => x.pads.length)) {
    const bottom = F.side === "B", c = at(F.at[0], F.at[1]), rot = F.angle || 0, pins = [];
    const local = (abs) => { let d = [abs[0] - c[0], abs[1] - c[1]]; if (bottom) d = [-d[0], d[1]]; return rotY(d, -rot); };      // the inverse of « turned counter-clockwise, then mirrored in X »
    F.pads.forEach((p) => {
      const q = rotK(p.at, rot), A = at(F.at[0] + q[0], F.at[1] + q[1]), tht = p.type === "thru_hole", np = p.type === "np_thru_hole";
      const def = p.shape === "circle" ? `<Circle diameter="${f(p.size[0])}"/>` : p.shape === "oval" ? (p.size[0] === p.size[1] ? `<Circle diameter="${f(p.size[0])}"/>` : `<Oval width="${f(p.size[0])}" height="${f(p.size[1])}"/>`) : p.shape === "roundrect" ? `<RectRound width="${f(p.size[0])}" height="${f(p.size[1])}" radius="${f(0.25 * Math.min(...p.size))}"/>` : `<RectCenter width="${f(p.size[0])}" height="${f(p.size[1])}"/>`;
      const id = prim(def), xf = rot || bottom ? `<Xform rotation="${f(rot)}"${bottom ? ' mirror="true"' : ""}/>` : "", L = local(A);
      if (tht || np) feats.DRILL.push(`<Set${p.net ? ` net="${esc(p.net)}"` : ""}><Hole name="H${feats.DRILL.length + 1}" diameter="${f(p.drill)}" platingStatus="${np ? "NONPLATED" : "PLATED"}" plusTol="0" minusTol="0" ${xy(A)}/></Set>`);
      pins.push(`<Pin number="${p.n}" type="${tht || np ? "THRU" : "SURFACE"}" electricalType="ELECTRICAL"><Location ${xy(L)}/><StandardPrimitiveRef id="${id}"/></Pin>`);
      if (np) return;
      const net = p.net && !/^unconnected/.test(p.net) ? ` net="${esc(p.net)}"` : "";
      for (const l of tht ? CU : [bottom ? "BOTTOM" : "TOP"]) feats[l].push(`<Set${net} plate="${tht}"><Pad padstackDefRef="${F.fp}-${p.n}">${xf}<Location ${xy(A)}/><StandardPrimitiveRef id="${id}"/><PinRef componentRef="${F.ref}" pin="${p.n}"/></Pad></Set>`);
      addNet(p.net, F.ref, p.n);
    });
    /* the outline of the package : the courtyard of the KiCad footprint (Y turned up) */
    const b = F.crtBox ? F.crtBox : F.crt ? [-F.crt[0], -F.crt[1], F.crt[0], F.crt[1]] : [-F.circ, -F.circ, F.circ, F.circ];
    const poly = [[b[0], -b[1]], [b[2], -b[1]], [b[2], -b[3]], [b[0], -b[3]], [b[0], -b[1]]];
    pkgs.push(`<Package name="${F.fp}" type="OTHER" pinOne="1"${HEIGHT[F.ref] ? ` height="${f(HEIGHT[F.ref])}"` : ""}><Outline><Polygon><PolyBegin ${xy(poly[0])}/>${poly.slice(1).map((p) => `<PolyStepSegment ${xy(p)}/>`).join("")}</Polygon><LineDesc lineEnd="ROUND" lineWidth="0"/></Outline>${pins.join("")}</Package>`);
    comps.push(`<Component refDes="${F.ref}" packageRef="${F.fp}" layerRef="${bottom ? "BOTTOM" : "TOP"}" part="${esc(F.value)}" mountType="${F.pads.some((p) => p.type === "thru_hole") ? "THMT" : "SMT"}" height="${f(HEIGHT[F.ref] || 0)}" standoff="0">${F.value && F.ref !== "H1" && F.ref !== "FID1" ? `<NonstandardAttribute name="VALUE" value="${esc(F.value)}" type="STRING"/>` : ""}<Xform rotation="${f(rot)}"${bottom ? ' mirror="true"' : ""}/><Location ${xy(c)}/></Component>`);
    if (!["H1", "FID1"].includes(F.ref)) { const k = F.ref === "U1" ? "EX-SENSOR" : F.ref === "R1" ? "RES-4K7" : `${F.fp}-${F.value}`; if (!bom.has(k)) bom.set(k, { value: F.value, refs: [], lcsc: F.props && F.props.LCSC }); bom.get(k).refs.push(`<RefDes name="${F.ref}" packageRef="${F.fp}" populate="true" layerRef="${bottom ? "BOTTOM" : "TOP"}"/>`); }
  }
  /* tracks (a polyline, lines, an arc), vias, planes and a partial pour */
  const poly = (n, l, pts, w) => feats[l].push(`<Set net="${esc(n)}"><Features><Location x="0" y="0"/><Polyline><PolyBegin ${xy(pts[0])}/>${pts.slice(1).map((p) => `<PolyStepSegment ${xy(p)}/>`).join("")}<LineDescRef id="${line(w)}"/></Polyline></Features></Set>`);
  const seg = (n, l, a, b, w) => feats[l].push(`<Set net="${esc(n)}"><Features><Location x="0" y="0"/><Line startX="${f(a[0])}" startY="${f(a[1])}" endX="${f(b[0])}" endY="${f(b[1])}"><LineDescRef id="${line(w)}"/></Line></Features></Set>`);
  poly("+3V3", "TOP", [at(103, 88.38), at(109.175, 88.38), at(109.175, 90)], 0.4);
  seg("/SDA", "TOP", at(103, 90.92), at(105, 90.92), 0.2); poly("/SDA", "BOTTOM", [at(105, 90.92), at(118, 90.92), at(118, 91.365)], 0.2); seg("/SDA", "TOP", at(118, 91.365), at(122.525, 91.365), 0.2);
  poly("/LED_A", "TOP", [at(110.825, 90), at(110.825, 95), at(130 + 0.7875 * Math.SQRT1_2, 102 - 0.7875 * Math.SQRT1_2)], 0.2);
  { const s = at(103, 96), e = at(106, 99), c = at(106, 96); feats.BOTTOM.push(`<Set net="GND"><Features><Location x="0" y="0"/><Arc startX="${f(s[0])}" startY="${f(s[1])}" endX="${f(e[0])}" endY="${f(e[1])}" centerX="${f(c[0])}" centerY="${f(c[1])}" clockwise="false"><LineDescRef id="${line(0.3)}"/></Arc></Features></Set>`); }
  for (const [x, y, n] of [[105, 90.92, "/SDA"], [118, 91.365, "/SDA"], [106, 99, "GND"]]) {
    const A = at(x, y), id = prim(`<Circle diameter="0.6"/>`);
    for (const l of CU) feats[l].push(`<Set net="${esc(n)}" padUsage="VIA" plate="true"><Pad padstackDefRef="VIA0.6"><Location ${xy(A)}/><StandardPrimitiveRef id="${id}"/></Pad></Set>`);
    feats.DRILL.push(`<Set net="${esc(n)}" geometry="VIA"><Hole name="V${feats.DRILL.length + 1}" diameter="0.3" platingStatus="VIA" plusTol="0" minusTol="0" ${xy(A)}/></Set>`);
  }
  const rect = (x0, y0, x1, y1) => { const p = [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]; return `<PolyBegin ${xy(p[0])}/>${p.slice(1).map((q) => `<PolyStepSegment ${xy(q)}/>`).join("")}`; };
  for (const [n, l, b] of [["GND", "IN1", [100, 80, 140, 110]], ["+3V3", "IN2", [100, 80, 140, 110]], ["+3V3", "TOP", [130, 82, 139, 88]]]) feats[l].push(`<Set net="${esc(n)}"><Features><Location x="0" y="0"/><Contour><Polygon>${rect(...b)}<FillDescRef id="SOLID"/></Polygon></Contour></Features></Set>`);
  /* the profile : 40 × 30 mm, corners rounded 1 mm (arcs), a rectangular cut-out, a round hole */
  const P0 = at(100, 80), r = 1, X0 = P0[0], Y1 = P0[1], X1 = X0 + 40, Y0 = Y1 - 30, curve = (x, y, cx, cy, cw) => `<PolyStepCurve x="${f(x)}" y="${f(y)}" centerX="${f(cx)}" centerY="${f(cy)}" clockwise="${cw}"/>`;
  const outer = `<PolyBegin x="${f(X0 + r)}" y="${f(Y0)}"/><PolyStepSegment x="${f(X1 - r)}" y="${f(Y0)}"/>${curve(X1, Y0 + r, X1 - r, Y0 + r, false)}<PolyStepSegment x="${f(X1)}" y="${f(Y1 - r)}"/>${curve(X1 - r, Y1, X1 - r, Y1 - r, false)}<PolyStepSegment x="${f(X0 + r)}" y="${f(Y1)}"/>${curve(X0, Y1 - r, X0 + r, Y1 - r, false)}<PolyStepSegment x="${f(X0)}" y="${f(Y0 + r)}"/>${curve(X0 + r, Y0, X0 + r, Y0 + r, false)}`;
  const hc = at(104, 106), hole = `<PolyBegin x="${f(hc[0] + 1.6)}" y="${f(hc[1])}"/>${curve(hc[0] - 1.6, hc[1], hc[0], hc[1], false)}${curve(hc[0] + 1.6, hc[1], hc[0], hc[1], false)}`;
  const layer = (name, fn, side) => `<Layer name="${name}" layerFunction="${fn}" side="${side}" polarity="POSITIVE"/>`;
  const stack = [["TOP", 0.035], ["DIEL1", 0.1], ["IN1", 0.035], ["DIEL2", 1.24], ["IN2", 0.035], ["DIEL3", 0.1], ["BOTTOM", 0.035]];
  const avl = [["EX-SENSOR", "EX-SENSOR-01"], ["RES-4K7", "EX-RC0603-4K7"]];
  return [`<?xml version="1.0" encoding="UTF-8"?>`, `<!-- fictional sample, written by tools/ecad_samples_ipc2581.mjs (DynamiteOrbit.ai) -->`,
    `<IPC-2581 revision="C" xmlns="http://webstds.ipc.org/2581">`,
    `<Content roleRef="Owner"><FunctionMode mode="FABRICATION"/><StepRef name="capteur"/>${[...CU, "DRILL_1-4", "SS_TOP"].map((l) => `<LayerRef name="${l}"/>`).join("")}<BomRef name="capteur-bom"/>`,
    `<DictionaryLineDesc units="INCH">${[...lines].map(([w, id]) => `<EntryLineDesc id="${id}"><LineDesc lineEnd="ROUND" lineWidth="${IN(+w)}"/></EntryLineDesc>`).join("")}</DictionaryLineDesc>`,
    `<DictionaryFillDesc units="MILLIMETER"><EntryFillDesc id="SOLID"><FillDesc fillProperty="FILL"/></EntryFillDesc></DictionaryFillDesc>`,
    `<DictionaryStandard units="MILLIMETER">${[...prims].map(([d, id]) => `<EntryStandard id="${id}">${d}</EntryStandard>`).join("")}</DictionaryStandard></Content>`,
    `<LogisticHeader><Role id="Owner" roleFunction="SENDER"/><Enterprise id="EXEMPLE" name="Exemple" code="NONE"/><Person name="Designer" enterpriseRef="EXEMPLE" roleRef="Owner"/></LogisticHeader>`,
    `<HistoryRecord number="1" origination="2026-12-05T12:00:00" software="dynamiteorbit-samples" lastChange="2026-12-05T12:00:00"><FileRevision fileRevisionId="1" comment="" ><SoftwarePackage name="dynamiteorbit-samples" revision="1" vendor="DynamiteOrbit"><Certification certificationStatus="SELFTEST"/></SoftwarePackage></FileRevision></HistoryRecord>`,
    `<Bom name="capteur-bom"><BomHeader assembly="capteur" revision="A"><StepRef name="capteur"/></BomHeader>${[...bom].map(([k, b]) => `<BomItem OEMDesignNumberRef="${esc(k)}" quantity="${b.refs.length}" category="ELECTRICAL">${b.refs.join("")}<Characteristics category="ELECTRICAL"><Textual definitionSource="SAMPLE" textualCharacteristicName="VALUE" textualCharacteristicValue="${esc(b.value)}"/>${b.lcsc ? `<Textual definitionSource="SAMPLE" textualCharacteristicName="LCSC" textualCharacteristicValue="${b.lcsc}"/>` : ""}</Characteristics></BomItem>`).join("")}</Bom>`,
    `<Ecad name="capteur"><CadHeader units="MILLIMETER"/><CadData>`,
    layer("TOP", "CONDUCTOR", "TOP"), layer("DIEL1", "DIELPREG", "INTERNAL"), layer("IN1", "PLANE", "INTERNAL"), layer("DIEL2", "DIELCORE", "INTERNAL"), layer("IN2", "PLANE", "INTERNAL"), layer("DIEL3", "DIELPREG", "INTERNAL"), layer("BOTTOM", "CONDUCTOR", "BOTTOM"),
    `<Layer name="DRILL_1-4" layerFunction="DRILL" side="ALL" polarity="POSITIVE"><Span fromLayer="TOP" toLayer="BOTTOM"/></Layer>`, layer("SS_TOP", "SILKSCREEN", "TOP"),
    `<Stackup name="PRIMARY" overallThickness="1.6" whereMeasured="METAL" tolPlus="0" tolMinus="0"><StackupGroup name="GROUP" thickness="1.6" tolPlus="0" tolMinus="0">${stack.map(([l, t], i) => `<StackupLayer layerOrGroupRef="${l}" thickness="${t}" tolPlus="0" tolMinus="0" sequence="${i + 1}"/>`).join("")}</StackupGroup></Stackup>`,
    `<Step name="capteur"><Datum x="0" y="0"/><Profile><Polygon>${outer}</Polygon><Cutout>${rect(106, 100, 112, 104)}</Cutout><Cutout>${hole}</Cutout></Profile>`,
    ...pkgs, ...comps, ...[...nets].map(([n, refs]) => `<LogicalNet name="${esc(n)}">${refs.join("")}</LogicalNet>`),
    ...[...CU, "DRILL"].map((l) => `<LayerFeature layerRef="${l === "DRILL" ? "DRILL_1-4" : l}">${feats[l].join("\n")}</LayerFeature>`),
    `<LayerFeature layerRef="SS_TOP"><Set><Features><Location x="0" y="0"/><Line startX="20" startY="7" endX="24" endY="7"><LineDescRef id="${line(0.15)}"/></Line></Features></Set></LayerFeature>`,
    `</Step></CadData></Ecad>`, `<Avl name="capteur-avl"><AvlHeader title="AVL" source="SAMPLE" author="Designer" datetime="2026-12-05T12:00:00" version="1"/>${avl.map(([k, m]) => `<AvlItem OEMDesignNumber="${k}"><AvlVmpn qualified="true" chosen="true"><AvlMpn name="${m}"/><AvlVendor enterpriseRef="EXEMPLE"/></AvlVmpn></AvlItem>`).join("")}</Avl>`,
    `</IPC-2581>`, ""].join("\n");
}

/** A fictional Altium project file : INI text, its documents listed by [DocumentN] DocumentPath=… (read from usage). */
export const capteurPrjPcb = () => ["[Design]", "Version=1.0", "HierarchyMode=0", "", "[Document1]", "DocumentPath=capteur.SchDoc", "", "[Document2]", "DocumentPath=capteur.PcbDoc", "", "[Document3]", "DocumentPath=Libraries\\capteur.PcbLib", "", "[OutputGroup1]", "Name=Fabrication Outputs", ""].join("\r\n");

export const SAMPLES_IPC2581 = (CAPTEUR) => ({ "ipc2581/capteur.xml": capteurIpc2581(CAPTEUR), "altium/capteur.PrjPcb": capteurPrjPcb() });
